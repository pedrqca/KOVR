package br.dev.kovr.api.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {
    @Bean
    OpenAPI kovrOpenApi() {
        return new OpenAPI().info(new Info()
                .title("KOVR API")
                .version("v1")
                .description("API de acompanhamento de treinos. Disciplina gera progresso."));
    }
}
