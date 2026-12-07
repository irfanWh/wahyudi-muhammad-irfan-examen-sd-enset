package ma.enset.transferservice.projections;

import java.util.List;
import ma.enset.transferservice.domain.TransferStatus;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransferRepository extends JpaRepository<Transfer, String> {
    List<Transfer> findByStatusOrderByDateDesc(TransferStatus status);
}
