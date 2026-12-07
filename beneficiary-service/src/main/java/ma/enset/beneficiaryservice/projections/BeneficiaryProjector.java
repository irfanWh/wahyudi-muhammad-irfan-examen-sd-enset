package ma.enset.beneficiaryservice.projections;

import ma.enset.beneficiaryservice.events.BeneficiaryCreatedEvent;
import org.axonframework.eventhandling.EventHandler;
import org.springframework.stereotype.Component;

@Component
public class BeneficiaryProjector {
    private final BeneficiaryRepository repository;

    public BeneficiaryProjector(BeneficiaryRepository repository) {
        this.repository = repository;
    }

    @EventHandler
    public void on(BeneficiaryCreatedEvent event) {
        // A safe upsert: processing an event again does not create a duplicate.
        if (!repository.existsById(event.id())) {
            repository.save(new Beneficiary(event.id(), event.firstName(),
                    event.lastName(), event.rib(), event.personType()));
        }
    }
}
