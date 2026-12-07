package ma.enset.beneficiaryservice.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.web.filter.OncePerRequestFilter;

/** An internal MCP-only shared key; never accept user JWTs in its place. */
final class McpServiceKeyFilter extends OncePerRequestFilter {
    private final byte[] expected;

    McpServiceKeyFilter(String configured) {
        if (configured == null || configured.length() < 32) {
            throw new IllegalStateException("MCP_SERVICE_KEY must be at least 32 characters in secure mode");
        }
        this.expected = configured.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return !("/mcp".equals(path) || path.startsWith("/mcp/"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        String supplied = request.getHeader("X-MCP-Service-Key");
        if (supplied == null || !MessageDigest.isEqual(
                expected, supplied.getBytes(StandardCharsets.UTF_8))) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "MCP service authentication required");
            return;
        }
        chain.doFilter(request, response);
    }
}
