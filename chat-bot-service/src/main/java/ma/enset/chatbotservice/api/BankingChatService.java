package ma.enset.chatbotservice.api;

import java.util.Arrays;
import java.util.List;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.mcp.SyncMcpToolCallbackProvider;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BankingChatService {
    private static final String SYSTEM_INSTRUCTIONS = """
            Tu es l'assistant d'une application de virements bancaires de démonstration.
            Tu peux UNIQUEMENT lire les bénéficiaires et virements via les outils MCP disponibles.
            Avant de répondre à toute question sur les données bancaires, consulte l'outil approprié.
            N'invente jamais des bénéficiaires, montants, statuts ou virements.
            Si l'information demandée n'est pas disponible, signale-le.
            Ne prétends jamais avoir créé, validé, annulé ou exécuté un virement :
            tu ne disposes d'AUCUN outil de modification.
            Tu réponds en français, clairement et brièvement.
            """;

    private final ObjectProvider<ChatModel> chatModels;
    private final ObjectProvider<SyncMcpToolCallbackProvider> mcpTools;

    public BankingChatService(ObjectProvider<ChatModel> chatModels,
                              ObjectProvider<SyncMcpToolCallbackProvider> mcpTools) {
        this.chatModels = chatModels;
        this.mcpTools = mcpTools;
    }

    public String ask(String question) {
        ChatModel chatModel = chatModels.getIfAvailable();
        if (chatModel == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "OpenAI désactivé : configurer OPENAI_API_KEY et AI_CHAT_PROVIDER=openai");
        }
        SyncMcpToolCallbackProvider tools = mcpTools.getIfAvailable();
        if (tools == null || tools.getToolCallbacks().length == 0) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Aucun outil MCP disponible : démarrer beneficiary-service et transfer-service");
        }

        String answer = ChatClient.builder(chatModel)
                .defaultSystem(SYSTEM_INSTRUCTIONS)
                .defaultTools(tools)
                .build()
                .prompt()
                .user(question)
                .call()
                .content();
        return answer == null ? "" : answer;
    }

    public List<String> availableToolNames() {
        SyncMcpToolCallbackProvider tools = mcpTools.getIfAvailable();
        if (tools == null) {
            return List.of();
        }
        return Arrays.stream(tools.getToolCallbacks())
                .map(callback -> callback.getToolDefinition().name())
                .sorted()
                .toList();
    }
}
