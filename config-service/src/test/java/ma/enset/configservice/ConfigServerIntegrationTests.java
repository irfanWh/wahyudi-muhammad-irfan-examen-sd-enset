package ma.enset.configservice;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ConfigServerIntegrationTests {

    @LocalServerPort
    private int port;

    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void servesCentralizedGatewayRoutesFromNativeConfigRepo() throws Exception {
        HttpResponse<String> response = get("/gateway-service/default");
        assertEquals(200, response.statusCode(), response.body());
        assertTrue(response.body().contains("enset-native-config"), response.body());
        assertTrue(response.body().contains("beneficiary-queries"), response.body());
        assertTrue(response.body().contains("transfer-commands"), response.body());
        assertTrue(response.body().contains("chat-api"), response.body());
        assertTrue(response.body().contains("lb://beneficiary-service"), response.body());
    }

    @Test
    void servesServiceSpecificProperties() throws Exception {
        HttpResponse<String> response = get("/beneficiary-service/default");
        assertEquals(200, response.statusCode(), response.body());
        assertTrue(response.body().contains("validation-mode"), response.body());
    }

    private HttpResponse<String> get(String path) throws Exception {
        return http.send(HttpRequest.newBuilder(URI.create(
                        "http://localhost:" + port + path))
                .GET().build(), HttpResponse.BodyHandlers.ofString());
    }
}
