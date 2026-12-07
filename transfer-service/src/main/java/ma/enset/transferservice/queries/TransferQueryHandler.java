package ma.enset.transferservice.queries;

import java.util.List;
import ma.enset.transferservice.dto.TransferResponse;
import ma.enset.transferservice.projections.TransferRepository;
import org.axonframework.queryhandling.QueryHandler;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

@Component
public class TransferQueryHandler {
    private final TransferRepository repository;

    public TransferQueryHandler(TransferRepository repository) {
        this.repository = repository;
    }

    @QueryHandler
    public List<TransferResponse> handle(GetAllTransfersQuery query) {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "date")).stream()
                .map(TransferResponse::from).toList();
    }

    @QueryHandler
    public TransferResponse handle(GetTransferByIdQuery query) {
        return repository.findById(query.id()).map(TransferResponse::from).orElse(null);
    }

    @QueryHandler
    public List<TransferResponse> handle(GetTransfersByStatusQuery query) {
        return repository.findByStatusOrderByDateDesc(query.status()).stream()
                .map(TransferResponse::from).toList();
    }
}
