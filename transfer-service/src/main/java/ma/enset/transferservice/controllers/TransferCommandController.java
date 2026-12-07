package ma.enset.transferservice.controllers;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.Instant;
import java.util.UUID;
import ma.enset.transferservice.commands.CreateTransferCommand;
import ma.enset.transferservice.commands.UpdateTransferStatusCommand;
import ma.enset.transferservice.domain.TransferStatus;
import ma.enset.transferservice.dto.CreateTransferRequest;
import ma.enset.transferservice.dto.CreatedTransferResponse;
import ma.enset.transferservice.dto.TransferStatusResponse;
import ma.enset.transferservice.dto.UpdateTransferStatusRequest;
import org.axonframework.commandhandling.gateway.CommandGateway;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/commands/transfers")
public class TransferCommandController {
    private final CommandGateway commandGateway;

    public TransferCommandController(CommandGateway commandGateway) {
        this.commandGateway = commandGateway;
    }

    @PostMapping
    @ApiResponse(responseCode = "201", description = "Création acceptée")
    public ResponseEntity<CreatedTransferResponse> create(
            @Valid @RequestBody CreateTransferRequest request) {
        String id = UUID.randomUUID().toString();
        commandGateway.sendAndWait(new CreateTransferCommand(id, request.beneficiaryId(),
                request.sourceRib(), request.amount(), request.description(),
                Instant.now(), request.type()));
        return ResponseEntity.created(URI.create("/queries/transfers/" + id))
                .body(new CreatedTransferResponse(id, TransferStatus.PENDING));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TransferStatusResponse> changeStatus(
            @PathVariable String id, @Valid @RequestBody UpdateTransferStatusRequest request) {
        commandGateway.sendAndWait(new UpdateTransferStatusCommand(id, request.status()));
        return ResponseEntity.ok(new TransferStatusResponse(id, request.status()));
    }
}
