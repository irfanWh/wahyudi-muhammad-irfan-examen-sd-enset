package ma.enset.transferservice.mcp;

import java.util.List;
import ma.enset.transferservice.domain.TransferStatus;
import ma.enset.transferservice.dto.TransferResponse;
import ma.enset.transferservice.dto.TransfersResponse;
import ma.enset.transferservice.queries.GetAllTransfersQuery;
import ma.enset.transferservice.queries.GetTransferByIdQuery;
import ma.enset.transferservice.queries.GetTransfersByStatusQuery;
import org.axonframework.messaging.responsetypes.ResponseTypes;
import org.axonframework.queryhandling.QueryGateway;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

@Component
public class TransferReadTools {
    private final QueryGateway queries;

    public TransferReadTools(QueryGateway queries) {
        this.queries = queries;
    }

    @Tool(name = "list_transfers", description = "Lister les virements bancaires (lecture seule).")
    public List<TransferResponse> listTransfers() {
        return queries.query(new GetAllTransfersQuery(),
                ResponseTypes.instanceOf(TransfersResponse.class)).join().items();
    }

    @Tool(name = "get_transfer_by_id", description = "Lire les détails d'un virement par identifiant.")
    public TransferResponse getTransferById(String id) {
        return queries.query(new GetTransferByIdQuery(id),
                ResponseTypes.instanceOf(TransferResponse.class)).join();
    }

    @Tool(name = "list_transfers_by_status",
            description = "Lister les virements selon leur statut : PENDING, EXECUTED, REJECTED ou CANCELED.")
    public List<TransferResponse> listTransfersByStatus(TransferStatus status) {
        return queries.query(new GetTransfersByStatusQuery(status),
                ResponseTypes.instanceOf(TransfersResponse.class)).join().items();
    }
}
