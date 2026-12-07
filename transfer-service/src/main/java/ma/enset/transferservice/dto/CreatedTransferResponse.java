package ma.enset.transferservice.dto;

import ma.enset.transferservice.domain.TransferStatus;

public record CreatedTransferResponse(String id, TransferStatus status) {}
