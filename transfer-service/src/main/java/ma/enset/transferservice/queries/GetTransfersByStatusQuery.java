package ma.enset.transferservice.queries;

import ma.enset.transferservice.domain.TransferStatus;

public record GetTransfersByStatusQuery(TransferStatus status) {}
