const skipInstallation =
  process.env.CI === 'true' ||
  process.env.NODE_ENV === 'production' ||
  process.env.HUSKY === '0';

if (!skipInstallation) {
  const { default: husky } = await import('husky');
  const message = husky();

  if (message) {
    console.log(message);
  }
}
