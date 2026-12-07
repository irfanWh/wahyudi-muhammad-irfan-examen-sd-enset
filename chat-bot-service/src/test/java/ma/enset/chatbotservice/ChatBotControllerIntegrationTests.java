package ma.enset.chatbotservice;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ChatBotControllerIntegrationTests {

    @LocalServerPort
    private int port;

    private final HttpClient client = HttpClient.newHttpClient();

    @Test
    void noOpenAiKeyReturnsClearServiceUnavailable() throws Exception {
        HttpResponse<String> response = post("{\"message\":\"Liste les bénéficiaires\"}");
        assertEquals(503, response.statusCode(), response.body());
    }

    @Test
    void emptyQuestionIsRejected() throws Exception {
        HttpResponse<String> response = post("{\"message\":\"  \"}");
        assertEquals(400, response.statusCode(), response.body());
    }

    @Test
    void mcpToolListIsEmptyWhenMcpDisabledInIsolatedTests() throws Exception {
        HttpResponse<String> response = client.send(HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + "/api/chat/tools")).GET().build(),
                HttpResponse.BodyHandlers.ofString());
        assertEquals(200, response.statusCode(), response.body());
        assertEquals("[]", response.body());
    }

    private HttpResponse<String> post(String json) throws Exception {
        return client.send(HttpRequest.newBuilder(
                        URI.create("http://localhost:" + port + "/api/chat"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json)).build(),
                HttpResponse.BodyHandlers.ofString());
    }
}
