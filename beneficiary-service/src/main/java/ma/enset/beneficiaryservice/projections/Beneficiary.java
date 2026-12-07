package ma.enset.beneficiaryservice.projections;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import ma.enset.beneficiaryservice.domain.PersonType;

@Entity
@Table(name = "beneficiaries")
public class Beneficiary {

    @Id
    private String id;

    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    @Column(nullable = false, length = 24)
    private String rib;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PersonType personType;

    protected Beneficiary() {}

    public Beneficiary(String id, String firstName, String lastName,
                       String rib, PersonType personType) {
        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.rib = rib;
        this.personType = personType;
    }

    public String getId() { return id; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public String getRib() { return rib; }
    public PersonType getPersonType() { return personType; }
}
