package ma.enset.gatewayservice.security;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverterAdapter;
import org.springframework.security.web.server.SecurityWebFilterChain;

@Configuration
public class GatewaySecurity {
    @Bean
    @ConditionalOnProperty(name = "banking.security.enabled", havingValue = "true")
    SecurityWebFilterChain secure(ServerHttpSecurity http) {
        return http.csrf(ServerHttpSecurity.CsrfSpec::disable)
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .authorizeExchange(access -> access
                        .pathMatchers(HttpMethod.GET, "/actuator/health").permitAll()
                        .pathMatchers(HttpMethod.GET, "/queries/**", "/api/chat/tools")
                            .hasAnyAuthority("ROLE_VIEWER", "ROLE_OPERATOR")
                        .pathMatchers(HttpMethod.POST, "/commands/**")
                            .hasAuthority("ROLE_OPERATOR")
                        .pathMatchers(HttpMethod.PATCH, "/commands/**")
                            .hasAuthority("ROLE_OPERATOR")
                        .pathMatchers(HttpMethod.POST, "/api/chat")
                            .hasAnyAuthority("ROLE_VIEWER", "ROLE_OPERATOR")
                        .anyExchange().denyAll())
                .oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt
                        .jwtAuthenticationConverter(
                                new ReactiveJwtAuthenticationConverterAdapter(new RealmRoleConverter()))))
                .build();
    }

    // Maintains the standalone step-6/7/8 test environment without Keycloak.
    @Bean
    @ConditionalOnProperty(name = "banking.security.enabled", havingValue = "false", matchIfMissing = true)
    SecurityWebFilterChain localDemo(ServerHttpSecurity http) {
        return http.csrf(ServerHttpSecurity.CsrfSpec::disable)
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .authorizeExchange(access -> access.anyExchange().permitAll())
                .build();
    }
}
