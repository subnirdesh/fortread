package com.fortread.backend.auth.security;

import com.fortread.backend.auth.service.AuthService;
import com.fortread.backend.auth.service.JwtService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.NonNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * JWT Authentication Filter
 *
 * This filter runs on EVERY request and:
 * 1. Extracts JWT token from Authorization header
 * 2. Validates the token
 * 3. Sets authentication in Spring Security context
 *
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter  extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;


    @Override
    protected void doFilterInternal( @NonNull HttpServletRequest request,
                                     @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain
    ) throws ServletException, IOException {



        String path = request.getServletPath();

        if (path.startsWith("/swagger-ui") ||
                path.startsWith("/v3/api-docs") ||
                path.equals("/v3/api-docs") ||
                path.startsWith("/webjars")) {
            filterChain.doFilter(request, response);
            return;
        }

        // 1. Gets Authorization header
        final String authHeader=request.getHeader("Authorization");

        // 2. Checks if header exists and starts with Bearer
        if(authHeader==null || !authHeader.startsWith("Bearer ")){
            filterChain.doFilter(request,response);
            return;
        }


        try{

            // 3. Extracts token(removes "Bearer")
            final String jwt=authHeader.substring(7);

            // 4. Extract username(email) from token
            final String userEmail= jwtService.extractUserName(jwt);

            // 5. Checks if email exists and user not already authenticated
            if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {

                // 6. Loads user fo database
                UserDetails userDetails=customUserDetailsService.loadUserByUsername(userEmail);

                // 7. Validates token
                if(jwtService.isTokenValid(jwt,userDetails)){

                    // 8. Creates Authentication Token
                    UsernamePasswordAuthenticationToken authToken=new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities()
                    );

                    // 9. Sets additional details
                    authToken.setDetails(
                            new WebAuthenticationDetailsSource().buildDetails(request)
                    );

                    // 10. Sets authentication in Security Context
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        }
        catch (io.jsonwebtoken.ExpiredJwtException e) {
            // Don't write response — just clear context and continue
            // Axios interceptor will refresh and retry
            SecurityContextHolder.clearContext();
            filterChain.doFilter(request, response);  // ← let it continue

        }catch (Exception e) {
            System.out.println("JWT ERROR CLASS: " + e.getClass().getName());
            System.out.println("JWT ERROR MSG: " + e.getMessage());

            SecurityContextHolder.clearContext();

            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");

            response.getWriter().write("""
                {
                  "error": "Invalid or expired JWT token"
                }
            """);

            return;
        }


        // 11: Continues filter chain
        filterChain.doFilter(request, response);
    }
}
