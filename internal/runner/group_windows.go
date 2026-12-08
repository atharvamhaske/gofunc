package runner

import (
	"os/exec"
	"unsafe"

	"golang.org/x/sys/windows"
)

// processGroup puts the command in a job object so descendants die with it.
type processGroup struct {
	cmd *exec.Cmd
	job windows.Handle
}

func newProcessGroup(cmd *exec.Cmd) (*processGroup, error) {
	job, err := windows.CreateJobObject(nil, nil)
	if err != nil {
		return nil, err
	}
	info := windows.JOBOBJECT_EXTENDED_LIMIT_INFORMATION{BasicLimitInformation: windows.JOBOBJECT_BASIC_LIMIT_INFORMATION{LimitFlags: windows.JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE}}
	if _, err := windows.SetInformationJobObject(job, windows.JobObjectExtendedLimitInformation, uintptr(unsafe.Pointer(&info)), uint32(unsafe.Sizeof(info))); err != nil {
		_ = windows.CloseHandle(job)
		return nil, err
	}
	return &processGroup{cmd: cmd, job: job}, nil
}

func (g *processGroup) add() error {
	process, err := windows.OpenProcess(windows.PROCESS_SET_QUOTA|windows.PROCESS_TERMINATE, false, uint32(g.cmd.Process.Pid))
	if err != nil {
		return err
	}
	defer func() { _ = windows.CloseHandle(process) }()
	return windows.AssignProcessToJobObject(g.job, process)
}

// kill ends every process in the job. A command cancelled before it joins the
// job is still killed by exec once WaitDelay passes.
func (g *processGroup) kill() error { return windows.TerminateJobObject(g.job, 1) }

func (g *processGroup) close() { _ = windows.CloseHandle(g.job) }
