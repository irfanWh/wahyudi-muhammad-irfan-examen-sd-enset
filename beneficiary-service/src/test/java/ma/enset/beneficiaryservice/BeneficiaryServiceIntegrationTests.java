package ma.enset.beneficiaryservice;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import ma.enset.beneficiaryservice.commands.CreateBeneficiaryCommand;
import ma.enset.beneficiaryservice.domain.PersonType;
import ma.enset.beneficiaryservice.events.BeneficiaryCreatedEvent;
import org.axonframework.commandhandling.gateway.CommandGateway;
import org.axonframework.eventsourcing.eventstore.EventStore;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class BeneficiaryServiceIntegrationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private EventStore eventStore;

    @Autowired
    private CommandGateway commandGateway;

    private final HttpClient client = HttpClient.newHttpClient();

    @Test
    void createReadAndReplayBeneficiary() throws Exception {
        String rib = "123456789012345678901234";
        HttpResponse<String> created = post(
                """
                {"firstName":"Ahmed","lastName":"Alami","rib":"%s","personType":"PHYSICAL"}
                """.formatted(rib));

        assertEquals(201, created.statusCode(), created.body());
        assertEquals("application/json", created.headers().firstValue("content-type")
                .orElse("").split(";")[0]);
        Matcher id = Pattern.compile("\"id\":\"([^\"]+)\"").matcher(created.body());
        assertTrue(id.find(), created.body());
        String aggregateId = id.group(1);
        assertEquals("/queries/beneficiaries/" + aggregateId,
                created.headers().firstValue("location").orElse(""));

        var history = eventStore.readEvents(aggregateId).asStream().toList();
        assertEquals(1, history.size(), "The aggregate must be event sourced");
        assertInstanceOf(BeneficiaryCreatedEvent.class, history.getFirst().getPayload());
        BeneficiaryCreatedEvent recorded = (BeneficiaryCreatedEvent) history.getFirst().getPayload();
        assertEquals(rib, recorded.rib());

        HttpResponse<String> beneficiary = pollGet("/queries/beneficiaries/" + aggregateId);
        assertEquals(200, beneficiary.statusCode(), beneficiary.body());
        assertTrue(beneficiary.body().contains("Ahmed"), beneficiary.body());
        assertTrue(beneficiary.body().contains(rib), beneficiary.body());

        HttpResponse<String> all = get("/queries/beneficiaries");
        assertEquals(200, all.statusCode(), all.body());
        assertTrue(all.body().contains(aggregateId), all.body());
    }

    @Test
    void invalidRibIsRejectedWithoutNewEvent() throws Exception {
        HttpResponse<String> response = post(
                """
                {"firstName":"Sara","lastName":"Bennani","rib":"12X456","personType":"LEGAL"}
                """);
        assertEquals(400, response.statusCode(), response.body());
        assertTrue(response.body().contains("RIB"), response.body());
    }

    @Test
    void missingNameIsRejected() throws Exception {
        HttpResponse<String> response = post(
                """
                {"firstName":" ","lastName":"Bennani","rib":"123456789012345678901234","personType":"PHYSICAL"}
                """);
        assertEquals(400, response.statusCode(), response.body());
    }

    @Test
    void aggregateDirectlyRejectsAnInvalidRib() {
        CreateBeneficiaryCommand invalid = new CreateBeneficiaryCommand(
                UUID.randomUUID().toString(), "Samira", "Bennani", "INVALID", PersonType.LEGAL);
        RuntimeException thrown = assertThrows(RuntimeException.class,
                () -> commandGateway.sendAndWait(invalid));
        Throwable root = thrown;
        while (root.getCause() != null && root != root.getCause()) {
            root = root.getCause();
        }
        assertTrue(root.getMessage().contains("RIB"), root.toString());
    }

    @Test
    void unknownBeneficiaryReturnsNotFound() throws Exception {
        HttpResponse<String> response = get("/queries/beneficiaries/" + UUID.randomUUID());
        assertEquals(404, response.statusCode(), response.body());
    }

    private HttpResponse<String> post(String json) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url("/commands/beneficiaries")))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url(path))).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> pollGet(String path) throws Exception {
        HttpResponse<String> result = null;
        long deadline = System.nanoTime() + Duration.ofSeconds(5).toNanos();
        while (System.nanoTime() < deadline) {
            result = get(path);
            if (result.statusCode() == 200) {
                return result;
            }
            Thread.sleep(50);
        }
        return result;
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }
}
