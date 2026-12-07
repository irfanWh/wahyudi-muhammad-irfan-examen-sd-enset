package ma.enset.beneficiaryservice.commands;

import ma.enset.beneficiaryservice.domain.PersonType;
import org.axonframework.modelling.command.TargetAggregateIdentifier;

public record CreateBeneficiaryCommand(
        @TargetAggregateIdentifier String id,
        String firstName,
        String lastName,
        String rib,
        PersonType personType
) {}
