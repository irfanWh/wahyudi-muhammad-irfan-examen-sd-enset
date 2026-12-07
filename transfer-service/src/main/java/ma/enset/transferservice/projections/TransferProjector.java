package ma.enset.transferservice.projections;

import ma.enset.transferservice.events.TransferCreatedEvent;
import ma.enset.transferservice.events.TransferStatusUpdatedEvent;
import org.axonframework.eventhandling.EventHandler;
import org.springframework.stereotype.Component;

@Component
public class TransferProjector {
    private final TransferRepository repository;

    public TransferProjector(TransferRepository repository) {
        this.repository = repository;
    }

    @EventHandler
    public void on(TransferCreatedEvent event) {
        // A second delivery of the same event does not duplicate the projection.
        if (!repository.existsById(event.id())) {
            repository.save(new Transfer(event.id(), event.beneficiaryId(),
                    event.sourceRib(), event.amount(), event.description(),
                    event.date(), event.type(), event.status()));
        }
    }

    @EventHandler
    public void on(TransferStatusUpdatedEvent event) {
        Transfer transfer = repository.findById(event.id()).orElseThrow(
                () -> new IllegalStateException("Projection du virement introuvable : " + event.id()));
        if (transfer.getStatus() != event.status()) {
            transfer.setStatus(event.status());
            repository.save(transfer);
        }
    }
}
