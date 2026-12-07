package ma.enset.transferservice.events;

import java.time.Instant;
import ma.enset.transferservice.domain.TransferStatus;

public record TransferStatusUpdatedEvent(
        String id,
        TransferStatus status,
        Instant updatedAt
) {}
