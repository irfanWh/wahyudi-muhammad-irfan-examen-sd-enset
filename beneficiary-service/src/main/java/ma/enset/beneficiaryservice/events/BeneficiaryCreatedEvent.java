package ma.enset.beneficiaryservice.events;

import ma.enset.beneficiaryservice.domain.PersonType;

public record BeneficiaryCreatedEvent(
        String id,
        String firstName,
        String lastName,
        String rib,
        PersonType personType
) {}
