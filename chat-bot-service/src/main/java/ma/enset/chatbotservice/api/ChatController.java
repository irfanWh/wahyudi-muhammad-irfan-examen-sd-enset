package ma.enset.chatbotservice.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chat")
public class ChatController {
    private final BankingChatService chat;

    public ChatController(BankingChatService chat) {
        this.chat = chat;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> ask(@Valid @RequestBody ChatRequest request) {
        return ResponseEntity.ok(new ChatResponse(chat.ask(request.message())));
    }

    @GetMapping("/tools")
    public List<String> tools() {
        return chat.availableToolNames();
    }

    public record ChatRequest(@NotBlank @Size(max = 2000) String message) {}
    public record ChatResponse(String answer) {}
}
