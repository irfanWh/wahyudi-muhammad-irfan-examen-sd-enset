package ma.enset.beneficiaryservice;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class McpReadToolsTest {
    @Autowired
    @Qualifier("mcpReadTools")
    private ToolCallbackProvider tools;

    @Test
    void exposesOnlyApprovedReadOnlyQueries() {
        Set<String> names = Arrays.stream(tools.getToolCallbacks())
                .map(tool -> tool.getToolDefinition().name())
                .collect(Collectors.toSet());
        assertEquals(Set.of("list_beneficiaries", "get_beneficiary_by_id"), names);
    }
}
