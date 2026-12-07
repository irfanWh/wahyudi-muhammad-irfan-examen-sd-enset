package ma.enset.beneficiaryservice.aggregates;

import ma.enset.beneficiaryservice.commands.CreateBeneficiaryCommand;
import ma.enset.beneficiaryservice.domain.PersonType;
import ma.enset.beneficiaryservice.errors.BusinessRuleException;
import ma.enset.beneficiaryservice.events.BeneficiaryCreatedEvent;
import org.axonframework.commandhandling.CommandHandler;
import org.axonframework.eventsourcing.EventSourcingHandler;
import org.axonframework.modelling.command.AggregateIdentifier;
import org.axonframework.modelling.command.AggregateLifecycle;
import org.axonframework.spring.stereotype.Aggregate;

@Aggregate
public class BeneficiaryAggregate {

    @AggregateIdentifier
    private String id;
    private String firstName;
    private String lastName;
    private String rib;
    private PersonType personType;

    protected BeneficiaryAggregate() {
        // Axon restores aggregate state by replaying its events.
    }

    @CommandHandler
    public BeneficiaryAggregate(CreateBeneficiaryCommand command) {
        if (isBlank(command.id()) || isBlank(command.firstName())
                || isBlank(command.lastName()) || command.personType() == null) {
            throw new BusinessRuleException("Les données du bénéficiaire sont obligatoires");
        }
        if (!validateRib(command.rib())) {
            throw new BusinessRuleException("RIB invalide (24 chiffres attendus pour cette simulation)");
        }

        AggregateLifecycle.apply(new BeneficiaryCreatedEvent(
                command.id(),
                command.firstName().trim(),
                command.lastName().trim(),
                command.rib(),
                command.personType()));
    }

    @EventSourcingHandler
    public void on(BeneficiaryCreatedEvent event) {
        id = event.id();
        firstName = event.firstName();
        lastName = event.lastName();
        rib = event.rib();
        personType = event.personType();
    }

    private boolean validateRib(String value) {
        // Simulation of the external RIB-validation REST service.
        // This only checks the 24-digit format; it is NOT a bank validation.
        return value != null && value.matches("[0-9]{24}");
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
