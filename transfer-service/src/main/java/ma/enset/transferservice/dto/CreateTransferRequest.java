package ma.enset.transferservice.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import ma.enset.transferservice.domain.TransferType;

public record CreateTransferRequest(
        @NotBlank String beneficiaryId,
        @NotBlank @Pattern(regexp = "[0-9]{24}", message = "Le RIB doit contenir 24 chiffres") String sourceRib,
        @NotNull @DecimalMin(value = "100.00", inclusive = false,
                message = "Le montant doit dépasser 100 DH")
        @Digits(integer = 15, fraction = 2) BigDecimal amount,
        @NotBlank @Size(max = 500) String description,
        @NotNull TransferType type
) {}
