package ma.enset.gatewayservice;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.route.RouteDefinition;
import org.springframework.cloud.gateway.route.RouteDefinitionLocator;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class GatewayRouteConfigurationTests {

    @Autowired
    private RouteDefinitionLocator routes;

    @Test
    void loadsConfiguredReactiveRoute() {
        List<RouteDefinition> all = routes.getRouteDefinitions().collectList().block();
        assertNotNull(all);
        RouteDefinition definition = all.stream()
                .filter(route -> route.getId().equals("beneficiary-query-test"))
                .findFirst()
                .orElseThrow();
        assertEquals("http", definition.getUri().getScheme());
        assertEquals("localhost", definition.getUri().getHost());
        assertTrue(definition.getPredicates().stream()
                .anyMatch(predicate -> predicate.getName().equals("Path")));
    }
}
