package br.dev.kovr.api.exercise;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.dao.DataIntegrityViolationException;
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

    @Test
    void updateReturnsOk() throws Exception {
        var id = UUID.randomUUID();
        when(exercicioService.update(any(), any())).thenReturn(
                new ExerciseDtos.ExerciseResponse(id, "Supino inclinado", "Peito", null, false));

        mockMvc.perform(put("/api/v1/exercises/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Supino inclinado","grupoMuscular":"Peito"}
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void deleteReturnsNoContent() throws Exception {
        mockMvc.perform(delete("/api/v1/exercises/{id}", UUID.randomUUID()))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteInUseReturnsConflictProblemDetail() throws Exception {
        var id = UUID.randomUUID();
        doThrow(new DataIntegrityViolationException("foreign key"))
                .when(exercicioService).delete(id);

        mockMvc.perform(delete("/api/v1/exercises/{id}", id))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Não é possível excluir este exercício porque ele está em uso em planos ou treinos registrados."))
                .andExpect(jsonPath("$.status").value(409));
    }
}
