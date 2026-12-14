package br.dev.kovr.api.exercise;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/exercises")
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
}
