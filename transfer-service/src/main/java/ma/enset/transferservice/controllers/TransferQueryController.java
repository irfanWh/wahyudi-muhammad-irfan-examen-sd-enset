package ma.enset.transferservice.controllers;

import java.util.List;
import ma.enset.transferservice.domain.TransferStatus;
import ma.enset.transferservice.dto.TransferResponse;
import ma.enset.transferservice.dto.TransfersResponse;
import ma.enset.transferservice.queries.GetAllTransfersQuery;
import ma.enset.transferservice.queries.GetTransferByIdQuery;
import ma.enset.transferservice.queries.GetTransfersByStatusQuery;
import org.axonframework.messaging.responsetypes.ResponseTypes;
import org.axonframework.queryhandling.QueryGateway;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/queries/transfers")
public class TransferQueryController {
    private final QueryGateway queryGateway;

    public TransferQueryController(QueryGateway queryGateway) {
        this.queryGateway = queryGateway;
    }

    @GetMapping
    public List<TransferResponse> all(@RequestParam(required = false) TransferStatus status) {
        return status == null
                ? queryGateway.query(new GetAllTransfersQuery(),
                        ResponseTypes.instanceOf(TransfersResponse.class)).join().items()
                : queryGateway.query(new GetTransfersByStatusQuery(status),
                        ResponseTypes.instanceOf(TransfersResponse.class)).join().items();
    }

    @GetMapping("/{id}")
    public ResponseEntity<TransferResponse> byId(@PathVariable String id) {
        TransferResponse transfer = queryGateway.query(new GetTransferByIdQuery(id),
                ResponseTypes.instanceOf(TransferResponse.class)).join();
        return ResponseEntity.ofNullable(transfer);
    }
}
