package br.dev.kovr.api.exercise;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ExercicioController.class)
class ExercicioControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExercicioService exercicioService;

    @Test
    void createReturnsCreated() throws Exception {
        when(exercicioService.create(any())).thenReturn(
                new ExerciseDtos.ExerciseResponse(UUID.randomUUID(), "Supino", "Peito", null, false));

        mockMvc.perform(post("/api/v1/exercises")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Supino","grupoMuscular":"Peito"}
                                """))
                .andExpect(status().isCreated());
    }
}
