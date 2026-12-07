package ma.enset.transferservice.mcp;

import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.ai.tool.method.MethodToolCallbackProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TransferMcpConfiguration {

    @Bean
    public ToolCallbackProvider mcpReadTools(TransferReadTools tools) {
        return MethodToolCallbackProvider.builder().toolObjects(tools).build();
    }
}
