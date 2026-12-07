package ma.enset.transferservice;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import ma.enset.transferservice.commands.CreateTransferCommand;
import ma.enset.transferservice.commands.UpdateTransferStatusCommand;
import ma.enset.transferservice.domain.TransferStatus;
import ma.enset.transferservice.domain.TransferType;
import ma.enset.transferservice.events.TransferCreatedEvent;
import ma.enset.transferservice.events.TransferStatusUpdatedEvent;
import org.axonframework.commandhandling.gateway.CommandGateway;
import org.axonframework.eventsourcing.eventstore.EventStore;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class TransferServiceIntegrationTests {

    private static final String VALID_RIB = "123456789012345678901234";
    private static final String BENEFICIARY_ID = "beneficiary-001";

    @LocalServerPort
    private int port;

    @Autowired
    private EventStore eventStore;

    @Autowired
    private CommandGateway commandGateway;

    private final HttpClient client = HttpClient.newHttpClient();

    @Test
    void creationAt101DirhamsStoresEventAndProjectsFullTransfer() throws Exception {
        HttpResponse<String> created = createTransfer("101.00");
        assertEquals(201, created.statusCode(), created.body());
        assertTrue(created.body().contains("\"status\":\"PENDING\""), created.body());

        String id = extractId(created.body());
        assertEquals("/queries/transfers/" + id,
                created.headers().firstValue("location").orElse(""));

        var history = eventStore.readEvents(id).asStream().toList();
        assertEquals(1, history.size());
        assertInstanceOf(TransferCreatedEvent.class, history.getFirst().getPayload());
        TransferCreatedEvent event = (TransferCreatedEvent) history.getFirst().getPayload();
        assertEquals(new BigDecimal("101.00"), event.amount());
        assertEquals(BENEFICIARY_ID, event.beneficiaryId());
        assertEquals(TransferStatus.PENDING, event.status());
        assertNotNull(event.date());

        HttpResponse<String> projection = waitForStatus(id, TransferStatus.PENDING);
        assertEquals(200, projection.statusCode(), projection.body());
        assertTrue(projection.body().contains("\"beneficiaryId\":\"" + BENEFICIARY_ID + "\""), projection.body());
        assertTrue(projection.body().contains("\"sourceRib\":\"" + VALID_RIB + "\""), projection.body());
        assertTrue(projection.body().contains("\"type\":\"NORMAL\""), projection.body());
        assertTrue(projection.body().contains("\"description\":\"Virement de test\""), projection.body());

        HttpResponse<String> all = get("/queries/transfers");
        assertEquals(200, all.statusCode());
        assertTrue(all.body().contains(id), all.body());
        HttpResponse<String> filtered = get("/queries/transfers?status=PENDING");
        assertEquals(200, filtered.statusCode());
        assertTrue(filtered.body().contains(id), filtered.body());
    }

    @Test
    void exactly100DirhamsIsRejected() throws Exception {
        HttpResponse<String> response = createTransfer("100.00");
        assertEquals(400, response.statusCode(), response.body());
    }

    @Test
    void amountBelow100AndNegativeAreRejected() throws Exception {
        assertEquals(400, createTransfer("99.99").statusCode());
        assertEquals(400, createTransfer("-5").statusCode());
        assertEquals(400, createTransfer("100.001").statusCode());
    }

    @Test
    void amountExceedingSimulatedBalanceIsRejected() throws Exception {
        HttpResponse<String> response = createTransfer("10000.01");
        assertEquals(400, response.statusCode(), response.body());
    }

    @Test
    void transferUpToSimulatedBalanceIsAccepted() throws Exception {
        HttpResponse<String> boundary = createTransfer("100.01");
        assertEquals(201, boundary.statusCode(), boundary.body());
        HttpResponse<String> response = createTransfer("10000.00");
        assertEquals(201, response.statusCode(), response.body());
    }

    @Test
    void invalidSourceRibAndRequiredFieldsAreRejected() throws Exception {
        assertEquals(400, post("""
                {"beneficiaryId":"beneficiary-001","sourceRib":"ABC",
                  "amount":500,"description":"Test","type":"NORMAL"}
                """).statusCode());
        assertEquals(400, post("""
                {"beneficiaryId":"","sourceRib":"123456789012345678901234",
                  "amount":500,"description":"Test","type":"NORMAL"}
                """).statusCode());
        assertEquals(400, post("""
                {"beneficiaryId":"beneficiary-001","sourceRib":"123456789012345678901234",
                  "amount":500,"description":"Test","type":"UNKNOWN"}
                """).statusCode());
    }

    @Test
    void aggregateRulesCannotBeBypassedThroughDirectCommands() {
        String id = UUID.randomUUID().toString();
        CreateTransferCommand invalidAmount = new CreateTransferCommand(
                id, BENEFICIARY_ID, VALID_RIB, new BigDecimal("100.00"),
                "Invalid command", Instant.now(), TransferType.INSTANT);
        assertThrows(RuntimeException.class, () -> commandGateway.sendAndWait(invalidAmount));

        CreateTransferCommand insufficient = new CreateTransferCommand(
                UUID.randomUUID().toString(), BENEFICIARY_ID, VALID_RIB,
                new BigDecimal("15000.00"), "Insufficient", Instant.now(), TransferType.NORMAL);
        assertThrows(RuntimeException.class, () -> commandGateway.sendAndWait(insufficient));
    }

    @Test
    void pendingMayChangeToAnyOfThreeTerminalStatesAndEventIsStored() throws Exception {
        for (TransferStatus terminal : new TransferStatus[]{
                TransferStatus.EXECUTED, TransferStatus.REJECTED, TransferStatus.CANCELED}) {
            HttpResponse<String> created = createTransfer("500.00");
            assertEquals(201, created.statusCode(), created.body());
            String id = extractId(created.body());
            assertEquals(200, waitForStatus(id, TransferStatus.PENDING).statusCode());

            HttpResponse<String> updated = patchStatus(id, terminal);
            assertEquals(200, updated.statusCode(), updated.body());
            assertTrue(updated.body().contains("\"status\":\"" + terminal + "\""), updated.body());
            HttpResponse<String> projection = waitForStatus(id, terminal);
            assertEquals(200, projection.statusCode(), projection.body());

            var history = eventStore.readEvents(id).asStream().toList();
            assertEquals(2, history.size(), "Create + change status must be stored");
            assertInstanceOf(TransferStatusUpdatedEvent.class, history.get(1).getPayload());
            TransferStatusUpdatedEvent updatedEvent =
                    (TransferStatusUpdatedEvent) history.get(1).getPayload();
            assertEquals(terminal, updatedEvent.status());
        }
    }

    @Test
    void terminalStateCannotBeChangedAgainAndNoExtraEventIsStored() throws Exception {
        HttpResponse<String> created = createTransfer("500.00");
        String id = extractId(created.body());
        assertEquals(200, patchStatus(id, TransferStatus.EXECUTED).statusCode());

        HttpResponse<String> denied = patchStatus(id, TransferStatus.CANCELED);
        assertEquals(400, denied.statusCode(), denied.body());
        assertTrue(denied.body().contains("Transition"), denied.body());
        assertEquals(2, eventStore.readEvents(id).asStream().count());
        assertEquals(200, waitForStatus(id, TransferStatus.EXECUTED).statusCode());
    }

    @Test
    void pendingToPendingIsRejectedAndNoEventIsStored() throws Exception {
        String id = extractId(createTransfer("200.00").body());
        assertEquals(400, patchStatus(id, TransferStatus.PENDING).statusCode());
        assertEquals(1, eventStore.readEvents(id).asStream().count());
    }

    @Test
    void directlySentInvalidStatusIsRejected() {
        String id = UUID.randomUUID().toString();
        commandGateway.sendAndWait(new CreateTransferCommand(id, BENEFICIARY_ID, VALID_RIB,
                new BigDecimal("500"), "A valid transfer", Instant.now(), TransferType.NORMAL));
        assertThrows(RuntimeException.class,
                () -> commandGateway.sendAndWait(new UpdateTransferStatusCommand(id, null)));
        assertEquals(1, eventStore.readEvents(id).asStream().count());
    }

    @Test
    void unknownTransferIsNotFoundForReadAndStatusUpdate() throws Exception {
        String id = UUID.randomUUID().toString();
        assertEquals(404, get("/queries/transfers/" + id).statusCode());
        HttpResponse<String> response = patchStatus(id, TransferStatus.EXECUTED);
        assertEquals(404, response.statusCode(), response.body());
    }

    private HttpResponse<String> createTransfer(String amount) throws Exception {
        return post("""
                {"beneficiaryId":"%s","sourceRib":"%s","amount":%s,
                 "description":"Virement de test","type":"NORMAL"}
                """.formatted(BENEFICIARY_ID, VALID_RIB, amount));
    }

    private HttpResponse<String> post(String body) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url("/commands/transfers")))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> patchStatus(String id, TransferStatus status) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url("/commands/transfers/" + id + "/status")))
                .header("Content-Type", "application/json")
                .method("PATCH", HttpRequest.BodyPublishers.ofString(
                        "{\"status\":\"" + status + "\"}")).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url(path))).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> waitForStatus(String id, TransferStatus status) throws Exception {
        HttpResponse<String> result = null;
        long deadline = System.nanoTime() + Duration.ofSeconds(6).toNanos();
        while (System.nanoTime() < deadline) {
            result = get("/queries/transfers/" + id);
            if (result.statusCode() == 200
                    && result.body().contains("\"status\":\"" + status + "\"")) {
                return result;
            }
            Thread.sleep(50);
        }
        fail("Projection is not updated to " + status + ": " + (result == null ? "" : result.body()));
        return result;
    }

    private static String extractId(String json) {
        Matcher matcher = Pattern.compile("\"id\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        assertTrue(matcher.find(), json);
        return matcher.group(1);
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }
}
