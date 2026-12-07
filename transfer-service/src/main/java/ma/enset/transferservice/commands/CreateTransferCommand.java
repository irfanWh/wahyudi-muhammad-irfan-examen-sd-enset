package ma.enset.transferservice.commands;

import java.math.BigDecimal;
import java.time.Instant;
import ma.enset.transferservice.domain.TransferType;
import org.axonframework.modelling.command.TargetAggregateIdentifier;

public record CreateTransferCommand(
        @TargetAggregateIdentifier String id,
        String beneficiaryId,
        String sourceRib,
        BigDecimal amount,
        String description,
        Instant date,
        TransferType type
) {}
