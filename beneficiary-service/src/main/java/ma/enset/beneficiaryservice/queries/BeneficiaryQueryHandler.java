package ma.enset.beneficiaryservice.queries;

import java.util.List;
import ma.enset.beneficiaryservice.dto.BeneficiaryResponse;
import ma.enset.beneficiaryservice.dto.BeneficiariesResponse;
import ma.enset.beneficiaryservice.projections.BeneficiaryRepository;
import org.axonframework.queryhandling.QueryHandler;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

@Component
public class BeneficiaryQueryHandler {
    private final BeneficiaryRepository repository;

    public BeneficiaryQueryHandler(BeneficiaryRepository repository) {
        this.repository = repository;
    }

    @QueryHandler
    public BeneficiariesResponse handle(GetAllBeneficiariesQuery query) {
        return new BeneficiariesResponse(repository.findAll(Sort.by("lastName", "firstName")).stream()
                .map(BeneficiaryResponse::from).toList());
    }

    @QueryHandler
    public BeneficiaryResponse handle(GetBeneficiaryByIdQuery query) {
        return repository.findById(query.id()).map(BeneficiaryResponse::from).orElse(null);
    }
}
