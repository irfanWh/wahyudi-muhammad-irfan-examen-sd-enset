package ma.enset.beneficiaryservice.controllers;

import java.util.List;
import ma.enset.beneficiaryservice.dto.BeneficiaryResponse;
import ma.enset.beneficiaryservice.dto.BeneficiariesResponse;
import ma.enset.beneficiaryservice.queries.GetAllBeneficiariesQuery;
import ma.enset.beneficiaryservice.queries.GetBeneficiaryByIdQuery;
import org.axonframework.messaging.responsetypes.ResponseTypes;
import org.axonframework.queryhandling.QueryGateway;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/queries/beneficiaries")
public class BeneficiaryQueryController {
    private final QueryGateway queryGateway;

    public BeneficiaryQueryController(QueryGateway queryGateway) {
        this.queryGateway = queryGateway;
    }

    @GetMapping
    public List<BeneficiaryResponse> all() {
        return queryGateway.query(new GetAllBeneficiariesQuery(),
                ResponseTypes.instanceOf(BeneficiariesResponse.class)).join().items();
    }

    @GetMapping("/{id}")
    public ResponseEntity<BeneficiaryResponse> byId(@PathVariable String id) {
        BeneficiaryResponse beneficiary = queryGateway.query(
                new GetBeneficiaryByIdQuery(id),
                ResponseTypes.instanceOf(BeneficiaryResponse.class)).join();
        return ResponseEntity.ofNullable(beneficiary);
    }
}
