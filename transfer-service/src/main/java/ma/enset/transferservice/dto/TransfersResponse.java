package ma.enset.transferservice.dto;

import java.util.List;

/** Typed query envelope for distributed Axon Server query responses. */
public record TransfersResponse(List<TransferResponse> items) {}
