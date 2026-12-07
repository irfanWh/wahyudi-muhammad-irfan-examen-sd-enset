package ma.enset.transferservice.dto;

import java.math.BigDecimal;
import java.time.Instant;
import ma.enset.transferservice.domain.TransferStatus;
import ma.enset.transferservice.domain.TransferType;
import ma.enset.transferservice.projections.Transfer;

public record TransferResponse(String id, String beneficiaryId, String sourceRib,
                               BigDecimal amount, String description, Instant date,
                               TransferType type, TransferStatus status) {
    public static TransferResponse from(Transfer transfer) {
        return new TransferResponse(transfer.getId(), transfer.getBeneficiaryId(),
                transfer.getSourceRib(), transfer.getAmount(), transfer.getDescription(),
                transfer.getDate(), transfer.getType(), transfer.getStatus());
    }
}
