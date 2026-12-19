import styles from './ManagerLoginHelp.module.css'

export function ManagerLoginHelp() {
  return (
    <aside className={styles.help} aria-label="Account access information">
      <h2>Need an account?</h2>
      <p>
        Ask your site administrator to create a Manager account for you. There is no public
        sign-up, and account access is provided by an administrator.
      </p>
    </aside>
  )
}
