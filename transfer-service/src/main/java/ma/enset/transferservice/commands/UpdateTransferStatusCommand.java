package ma.enset.transferservice.commands;

import ma.enset.transferservice.domain.TransferStatus;
import org.axonframework.modelling.command.TargetAggregateIdentifier;

public record UpdateTransferStatusCommand(
        @TargetAggregateIdentifier String id,
        TransferStatus status
) {}
