//go:build unix

package runner

import (
	"errors"
	"os"
	"os/exec"
	"syscall"
)

// processGroup puts the command in its own group so descendants die with it.
type processGroup struct{ cmd *exec.Cmd }

func newProcessGroup(cmd *exec.Cmd) (*processGroup, error) {
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	return &processGroup{cmd: cmd}, nil
}

func (g *processGroup) add() error { return nil }

func (g *processGroup) kill() error {
	err := syscall.Kill(-g.cmd.Process.Pid, syscall.SIGKILL)
	if errors.Is(err, syscall.ESRCH) {
		return os.ErrProcessDone
	}
	return err
}

func (g *processGroup) close() {}
