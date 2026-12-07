package ma.enset.beneficiaryservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import ma.enset.beneficiaryservice.domain.PersonType;

public record CreateBeneficiaryRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotBlank @Pattern(regexp = "[0-9]{24}", message = "Le RIB doit contenir 24 chiffres") String rib,
        @NotNull PersonType personType
) {}
