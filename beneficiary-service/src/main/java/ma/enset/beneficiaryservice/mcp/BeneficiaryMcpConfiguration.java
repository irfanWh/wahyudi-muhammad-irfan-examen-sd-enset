package ma.enset.beneficiaryservice.mcp;

import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.ai.tool.method.MethodToolCallbackProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class BeneficiaryMcpConfiguration {

    @Bean
    public ToolCallbackProvider mcpReadTools(BeneficiaryReadTools tools) {
        return MethodToolCallbackProvider.builder().toolObjects(tools).build();
    }
}
