package ma.enset.beneficiaryservice.mcp;

import java.util.List;
import ma.enset.beneficiaryservice.dto.BeneficiaryResponse;
import ma.enset.beneficiaryservice.dto.BeneficiariesResponse;
import ma.enset.beneficiaryservice.queries.GetAllBeneficiariesQuery;
import ma.enset.beneficiaryservice.queries.GetBeneficiaryByIdQuery;
import org.axonframework.messaging.responsetypes.ResponseTypes;
import org.axonframework.queryhandling.QueryGateway;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

@Component
public class BeneficiaryReadTools {
    private final QueryGateway queries;

    public BeneficiaryReadTools(QueryGateway queries) {
        this.queries = queries;
    }

    @Tool(name = "list_beneficiaries", description = "Lister les bénéficiaires bancaires (lecture seule).")
    public List<BeneficiaryResponse> listBeneficiaries() {
        return queries.query(new GetAllBeneficiariesQuery(),
                ResponseTypes.instanceOf(BeneficiariesResponse.class)).join().items();
    }

    @Tool(name = "get_beneficiary_by_id",
            description = "Consulter un bénéficiaire par son identifiant, sans modifier les données.")
    public BeneficiaryResponse getBeneficiaryById(String id) {
        return queries.query(new GetBeneficiaryByIdQuery(id),
                ResponseTypes.instanceOf(BeneficiaryResponse.class)).join();
    }
}
