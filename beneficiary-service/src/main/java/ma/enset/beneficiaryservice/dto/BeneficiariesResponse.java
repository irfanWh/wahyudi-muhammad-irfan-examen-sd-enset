package ma.enset.beneficiaryservice.dto;

import java.util.List;

/** Concrete response envelope preserves element types across Axon Server serialization. */
public record BeneficiariesResponse(List<BeneficiaryResponse> items) {}
