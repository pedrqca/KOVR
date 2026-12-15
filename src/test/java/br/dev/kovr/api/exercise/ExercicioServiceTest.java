package br.dev.kovr.api.exercise;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.common.ResourceNotFoundException;
import br.dev.kovr.api.config.CurrentUserProvider;
import br.dev.kovr.api.user.Usuario;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

@ExtendWith(MockitoExtension.class)
class ExercicioServiceTest {
    @Mock
    private ExercicioRepository exerciseRepository;
    @Mock
    private CurrentUserProvider currentUserProvider;

    private final UUID userId = UUID.randomUUID();
    private ExercicioService service;

    @BeforeEach
    void setUp() {
        service = new ExercicioService(exerciseRepository, currentUserProvider);
    }

    @Test
    void updateOwnedCustomExercise() {
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        var exercise = new Exercicio(userId, "Supino", "Peito", null);
        when(exerciseRepository.findById(exercise.getId())).thenReturn(Optional.of(exercise));

        var response = service.update(exercise.getId(),
                new ExerciseDtos.UpdateExerciseRequest("  Supino inclinado ", " Peito ", "  Inclinado  "));

        assertEquals("Supino inclinado", response.nome());
        assertEquals("Peito", response.grupoMuscular());
        assertEquals("Inclinado", response.descricao());
    }

    @Test
    void globalExerciseCannotBeEdited() {
        var exercise = new Exercicio(null, "Supino", "Peito", null);
        when(exerciseRepository.findById(exercise.getId())).thenReturn(Optional.of(exercise));

        assertThrows(BusinessRuleException.class, () -> service.update(exercise.getId(),
                new ExerciseDtos.UpdateExerciseRequest("Supino inclinado", "Peito", null)));
    }

    @Test
    void globalExerciseCannotBeDeleted() {
        var exercise = new Exercicio(null, "Supino", "Peito", null);
        when(exerciseRepository.findById(exercise.getId())).thenReturn(Optional.of(exercise));

        assertThrows(BusinessRuleException.class, () -> service.delete(exercise.getId()));
    }

    @Test
    void exerciseOwnedByAnotherUserIsNotFound() {
        var exercise = new Exercicio(UUID.randomUUID(), "Supino", "Peito", null);
        when(exerciseRepository.findById(exercise.getId())).thenReturn(Optional.of(exercise));
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);

        assertThrows(ResourceNotFoundException.class, () -> service.delete(exercise.getId()));
    }

    @Test
    void deleteInUseExerciseReturnsConflict() {
        var user = mock(Usuario.class);
        when(user.getId()).thenReturn(userId);
        when(currentUserProvider.getCurrentUser()).thenReturn(user);
        var exercise = new Exercicio(userId, "Supino", "Peito", null);
        when(exerciseRepository.findById(exercise.getId())).thenReturn(Optional.of(exercise));
        doThrow(new DataIntegrityViolationException("foreign key"))
                .when(exerciseRepository).flush();

        assertThrows(DataIntegrityViolationException.class, () -> service.delete(exercise.getId()));
    }
}
