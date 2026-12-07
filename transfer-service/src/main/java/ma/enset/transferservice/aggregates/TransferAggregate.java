package ma.enset.transferservice.aggregates;

import java.math.BigDecimal;
import java.time.Instant;
import ma.enset.transferservice.commands.CreateTransferCommand;
import ma.enset.transferservice.commands.UpdateTransferStatusCommand;
import ma.enset.transferservice.domain.TransferStatus;
import ma.enset.transferservice.domain.TransferType;
import ma.enset.transferservice.errors.BusinessRuleException;
import ma.enset.transferservice.events.TransferCreatedEvent;
import ma.enset.transferservice.events.TransferStatusUpdatedEvent;
import org.axonframework.commandhandling.CommandHandler;
import org.axonframework.eventsourcing.EventSourcingHandler;
import org.axonframework.modelling.command.AggregateIdentifier;
import org.axonframework.modelling.command.AggregateLifecycle;
import org.axonframework.spring.stereotype.Aggregate;

@Aggregate
public class TransferAggregate {
    private static final BigDecimal MINIMUM_EXCLUSIVE = new BigDecimal("100.00");
    private static final BigDecimal SIMULATED_BALANCE = new BigDecimal("10000.00");

    @AggregateIdentifier
    private String id;
    private String beneficiaryId;
    private String sourceRib;
    private BigDecimal amount;
    private String description;
    private Instant date;
    private TransferType type;
    private TransferStatus status;

    protected TransferAggregate() {
        // Required by Axon when reconstructing an aggregate from events.
    }

    @CommandHandler
    public TransferAggregate(CreateTransferCommand command) {
        if (isBlank(command.id()) || isBlank(command.beneficiaryId())
                || isBlank(command.description()) || command.date() == null
                || command.type() == null) {
            throw new BusinessRuleException("Données du virement manquantes");
        }
        if (command.description().trim().length() > 500) {
            throw new BusinessRuleException("Description trop longue (500 caractères maximum)");
        }
        if (command.sourceRib() == null || !command.sourceRib().matches("[0-9]{24}")) {
            throw new BusinessRuleException("RIB source invalide (24 chiffres requis pour le POC)");
        }
        if (command.amount() == null || command.amount().compareTo(MINIMUM_EXCLUSIVE) <= 0
                || command.amount().scale() > 2) {
            throw new BusinessRuleException("Le montant doit être strictement supérieur à 100 DH (2 décimales maximum)");
        }
        if (!hasSufficientBalance(command.sourceRib(), command.amount())) {
            throw new BusinessRuleException("Solde insuffisant pour effectuer le virement");
        }

        AggregateLifecycle.apply(new TransferCreatedEvent(
                command.id(), command.beneficiaryId(), command.sourceRib(),
                command.amount(), command.description().trim(), command.date(),
                command.type(), TransferStatus.PENDING));
    }

    @CommandHandler
    public void handle(UpdateTransferStatusCommand command) {
        if (command.status() == null || command.status() == TransferStatus.PENDING) {
            throw new BusinessRuleException("Nouvel état de virement invalide");
        }
        if (status != TransferStatus.PENDING) {
            throw new BusinessRuleException("Transition interdite : le virement est déjà dans un état terminal");
        }
        AggregateLifecycle.apply(new TransferStatusUpdatedEvent(
                id, command.status(), Instant.now()));
    }

    @EventSourcingHandler
    public void on(TransferCreatedEvent event) {
        id = event.id();
        beneficiaryId = event.beneficiaryId();
        sourceRib = event.sourceRib();
        amount = event.amount();
        description = event.description();
        date = event.date();
        type = event.type();
        status = event.status();
    }

    @EventSourcingHandler
    public void on(TransferStatusUpdatedEvent event) {
        status = event.status();
    }

    private boolean hasSufficientBalance(String rib, BigDecimal requestedAmount) {
        // POC simulation of an external REST balance-check service.
        // No funds are debited, reserved, or synchronized with a real bank.
        return rib != null && requestedAmount.compareTo(SIMULATED_BALANCE) <= 0;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
