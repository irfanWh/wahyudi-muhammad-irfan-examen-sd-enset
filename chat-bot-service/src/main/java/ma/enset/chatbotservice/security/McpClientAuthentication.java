package ma.enset.chatbotservice.security;

import io.modelcontextprotocol.client.transport.customizer.McpSyncHttpClientRequestCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Adds the internal service credential, never the browser's access token, to MCP calls. */
@Configuration
public class McpClientAuthentication {
    @Bean
    @ConditionalOnProperty(name = "banking.security.enabled", havingValue = "true")
    McpSyncHttpClientRequestCustomizer mcpServiceKey(@Value("${MCP_SERVICE_KEY:}") String key) {
        if (key == null || key.length() < 32) {
            throw new IllegalStateException("MCP_SERVICE_KEY must be at least 32 characters in secure mode");
        }
        return (builder, method, uri, body, context) -> builder.header("X-MCP-Service-Key", key);
    }
}
