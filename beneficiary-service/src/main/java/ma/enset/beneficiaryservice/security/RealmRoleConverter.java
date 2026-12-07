package ma.enset.beneficiaryservice.security;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Map;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public class RealmRoleConverter implements Converter<Jwt, AbstractAuthenticationToken> {
    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Collection<GrantedAuthority> roles = new ArrayList<>();
        Map<String, Object> realm = jwt.getClaimAsMap("realm_access");
        Object raw = realm == null ? null : realm.get("roles");
        if (raw instanceof Collection<?> names) {
            for (Object name : names) {
                if ("VIEWER".equals(name) || "OPERATOR".equals(name)) {
                    roles.add(new SimpleGrantedAuthority("ROLE_" + name));
                }
            }
        }
        return new JwtAuthenticationToken(jwt, roles, jwt.getSubject());
    }
}
