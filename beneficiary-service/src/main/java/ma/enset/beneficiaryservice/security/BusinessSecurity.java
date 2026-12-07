package ma.enset.beneficiaryservice.security;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.beans.factory.annotation.Value;

@Configuration
public class BusinessSecurity {
    @Bean
    @ConditionalOnProperty(name = "banking.security.enabled", havingValue = "true")
    SecurityFilterChain secure(HttpSecurity http, @Value("${MCP_SERVICE_KEY:}") String mcpKey)
            throws Exception {
        JwtAuthenticationConverter roles = new JwtAuthenticationConverter();
        roles.setJwtGrantedAuthoritiesConverter(jwt -> new RealmRoleConverter().convert(jwt).getAuthorities());
        return http.csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(access -> access
                        .requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()
                        .requestMatchers("/mcp", "/mcp/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/queries/**")
                            .hasAnyAuthority("ROLE_VIEWER", "ROLE_OPERATOR")
                        .requestMatchers(HttpMethod.POST, "/commands/**")
                            .hasAuthority("ROLE_OPERATOR")
                        .requestMatchers(HttpMethod.PATCH, "/commands/**")
                            .hasAuthority("ROLE_OPERATOR")
                        .anyRequest().denyAll())
                .addFilterBefore(new McpServiceKeyFilter(mcpKey), UsernamePasswordAuthenticationFilter.class)
                .oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(roles)))
                .build();
    }

    @Bean
    @ConditionalOnProperty(name = "banking.security.enabled", havingValue = "false", matchIfMissing = true)
    SecurityFilterChain localDemo(HttpSecurity http) throws Exception {
        return http.csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(access -> access.anyRequest().permitAll())
                .build();
    }
}
