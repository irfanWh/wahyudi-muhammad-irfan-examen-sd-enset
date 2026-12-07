package ma.enset.beneficiaryservice.dto;

import ma.enset.beneficiaryservice.domain.PersonType;
import ma.enset.beneficiaryservice.projections.Beneficiary;

public record BeneficiaryResponse(
        String id, String firstName, String lastName, String rib, PersonType personType
) {
    public static BeneficiaryResponse from(Beneficiary beneficiary) {
        return new BeneficiaryResponse(beneficiary.getId(), beneficiary.getFirstName(),
                beneficiary.getLastName(), beneficiary.getRib(), beneficiary.getPersonType());
    }
}
