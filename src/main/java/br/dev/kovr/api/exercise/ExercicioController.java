package br.dev.kovr.api.exercise;

import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/exercises")
@SecurityRequirement(name = "BearerAuth")
public class ExercicioController {
    private final ExercicioService exercicioService;

    public ExercicioController(ExercicioService exercicioService) {
        this.exercicioService = exercicioService;
    }

    @GetMapping
    public List<ExerciseDtos.ExerciseResponse> list() {
        return exercicioService.list();
    }

    @PostMapping
    public ResponseEntity<ExerciseDtos.ExerciseResponse> create(
            @Valid @RequestBody ExerciseDtos.CreateExerciseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(exercicioService.create(request));
    }

    @PutMapping("/{id}")
    public ExerciseDtos.ExerciseResponse update(@PathVariable UUID id,
            @Valid @RequestBody ExerciseDtos.UpdateExerciseRequest request) {
        return exercicioService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) { exercicioService.delete(id); }
}
