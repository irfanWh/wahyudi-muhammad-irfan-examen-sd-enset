package ma.enset.transferservice.dto;

import ma.enset.transferservice.domain.TransferStatus;

public record TransferStatusResponse(String id, TransferStatus status) {}
