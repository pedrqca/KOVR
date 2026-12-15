package br.dev.kovr.api.user;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.dev.kovr.api.common.BusinessRuleException;
import br.dev.kovr.api.config.CurrentUserProvider;
import br.dev.kovr.api.exercise.ExercicioRepository;
import br.dev.kovr.api.session.RegistroSerieRepository;
import br.dev.kovr.api.workoutplan.ItemPlanoTreinoRepository;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {
    private static final UUID DEFAULT_USER_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Mock
    private CurrentUserProvider currentUserProvider;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private RegistroSerieRepository registroSerieRepository;
    @Mock
    private ItemPlanoTreinoRepository itemPlanoTreinoRepository;
    @Mock
    private ExercicioRepository exercicioRepository;

    private UsuarioService usuarioService;

    @BeforeEach
    void setUp() {
        usuarioService = new UsuarioService(currentUserProvider, usuarioRepository, passwordEncoder,
                registroSerieRepository, itemPlanoTreinoRepository, exercicioRepository, true, DEFAULT_USER_ID);
    }

    @Test
    void deleteMeRemovesOwnedReferencesAndAccountAfterPasswordConfirmation() {
        var usuario = Usuario.create("athlete@kovr.dev", "bcrypt-hash");
        when(currentUserProvider.getCurrentUser()).thenReturn(usuario);
        when(passwordEncoder.matches("senha-atual", "bcrypt-hash")).thenReturn(true);

        usuarioService.deleteMe(new UserDtos.DeleteAccountRequest("senha-atual"));

        InOrder deletionOrder = inOrder(registroSerieRepository, itemPlanoTreinoRepository,
                exercicioRepository, usuarioRepository);
        deletionOrder.verify(registroSerieRepository).deleteAllByUsuarioId(usuario.getId());
        deletionOrder.verify(itemPlanoTreinoRepository).deleteAllByUsuarioId(usuario.getId());
        deletionOrder.verify(exercicioRepository).deleteCustomExercisesByUsuarioId(usuario.getId());
        deletionOrder.verify(usuarioRepository).delete(usuario);
    }

    @Test
    void deleteMeRejectsAnIncorrectCurrentPasswordWithoutDeletingData() {
        var usuario = Usuario.create("athlete@kovr.dev", "bcrypt-hash");
        when(currentUserProvider.getCurrentUser()).thenReturn(usuario);
        when(passwordEncoder.matches("senha-errada", "bcrypt-hash")).thenReturn(false);

        assertThrows(IllegalArgumentException.class,
                () -> usuarioService.deleteMe(new UserDtos.DeleteAccountRequest("senha-errada")));

        verify(registroSerieRepository, never()).deleteAllByUsuarioId(usuario.getId());
        verify(itemPlanoTreinoRepository, never()).deleteAllByUsuarioId(usuario.getId());
        verify(exercicioRepository, never()).deleteCustomExercisesByUsuarioId(usuario.getId());
        verify(usuarioRepository, never()).delete(usuario);
    }

    @Test
    void deleteMeProtectsTheDefaultUserWhenSecurityIsDisabled() {
        var seedUser = Usuario.create("local@kovr.dev", null);
        var unsecuredService = new UsuarioService(currentUserProvider, usuarioRepository, passwordEncoder,
                registroSerieRepository, itemPlanoTreinoRepository, exercicioRepository, false, DEFAULT_USER_ID);
        when(currentUserProvider.getCurrentUser()).thenReturn(seedUser);

        assertThrows(BusinessRuleException.class,
                () -> unsecuredService.deleteMe(new UserDtos.DeleteAccountRequest("senha-atual")));

        verify(passwordEncoder, never()).matches("senha-atual", null);
        verify(registroSerieRepository, never()).deleteAllByUsuarioId(seedUser.getId());
        verify(itemPlanoTreinoRepository, never()).deleteAllByUsuarioId(seedUser.getId());
        verify(exercicioRepository, never()).deleteCustomExercisesByUsuarioId(seedUser.getId());
        verify(usuarioRepository, never()).delete(seedUser);
    }
}
