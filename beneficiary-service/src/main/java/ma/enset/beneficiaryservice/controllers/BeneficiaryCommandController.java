package ma.enset.beneficiaryservice.controllers;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.UUID;
import ma.enset.beneficiaryservice.commands.CreateBeneficiaryCommand;
import ma.enset.beneficiaryservice.dto.CreateBeneficiaryRequest;
import ma.enset.beneficiaryservice.dto.CreatedBeneficiaryResponse;
import org.axonframework.commandhandling.gateway.CommandGateway;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/commands/beneficiaries")
public class BeneficiaryCommandController {
    private final CommandGateway commandGateway;

    public BeneficiaryCommandController(CommandGateway commandGateway) {
        this.commandGateway = commandGateway;
    }

    @PostMapping
    @ApiResponse(responseCode = "201", description = "Création acceptée")
    public ResponseEntity<CreatedBeneficiaryResponse> create(
            @Valid @RequestBody CreateBeneficiaryRequest request) {
        String id = UUID.randomUUID().toString();
        commandGateway.sendAndWait(new CreateBeneficiaryCommand(
                id, request.firstName(), request.lastName(),
                request.rib(), request.personType()));
        return ResponseEntity.created(URI.create("/queries/beneficiaries/" + id))
                .body(new CreatedBeneficiaryResponse(id));
    }
}
