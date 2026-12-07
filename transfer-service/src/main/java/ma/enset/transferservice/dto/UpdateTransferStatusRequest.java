package ma.enset.transferservice.dto;

import jakarta.validation.constraints.NotNull;
import ma.enset.transferservice.domain.TransferStatus;

public record UpdateTransferStatusRequest(@NotNull TransferStatus status) {}
