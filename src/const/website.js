export default {
  title: 'SPC',
  logo: '统计过程控制',
  key: 'jvs',
  indexTitle: 'SPC 统计过程控制',
  whiteList: ['/login', '/404', '/401', '/lock'],
  whiteTagList: ['/login', '/404', '/401', '/lock'],
  lockPage: '/lock',
  tokenTime: 6000,
  infoTitle: 'SPC 统计过程控制',
  statusWhiteList: [428],
  isFirstPage: false,
  fistPage: {
    label: '首页',
    value: '/home',
    params: {},
    query: {},
    group: [],
    close: false,
  },
  menu: {
    props: {
      label: 'label',
      path: 'path',
      icon: 'icon',
    },
  },
}
