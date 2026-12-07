package ma.enset.chatbotservice;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.ai.mcp.SyncMcpToolCallbackProvider;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import static org.junit.jupiter.api.Assertions.*;

@EnabledIfEnvironmentVariable(named = "RUN_LIVE_MCP_TEST", matches = "true")
@SpringBootTest
@TestPropertySource(properties = {
        "spring.ai.model.chat=none",
        "spring.ai.mcp.client.enabled=true",
        "spring.ai.mcp.client.streamable-http.connections.beneficiaries.url=http://localhost:8081",
        "spring.ai.mcp.client.streamable-http.connections.transfers.url=http://localhost:8082"
})
class McpLiveIntegrationTests {
    @Autowired
    private SyncMcpToolCallbackProvider provider;

    @Test
    void remoteServersExposeFiveReadOnlyToolsAndHandleCalls() {
        ToolCallback[] callbacks = provider.getToolCallbacks();
        Set<String> names = Arrays.stream(callbacks)
                .map(t -> t.getToolDefinition().name())
                .collect(Collectors.toSet());

        assertEquals(Set.of("list_beneficiaries", "get_beneficiary_by_id",
                "list_transfers", "get_transfer_by_id", "list_transfers_by_status"), names);

        for (String name : new String[]{"list_beneficiaries", "list_transfers"}) {
            ToolCallback callback = Arrays.stream(callbacks)
                    .filter(t -> t.getToolDefinition().name().equals(name))
                    .findFirst().orElseThrow();
            String output = callback.call("{}");
            assertNotNull(output);
            assertFalse(output.isBlank(), "MCP tool must return a response: " + name);
        }
    }
}
